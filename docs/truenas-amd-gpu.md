# Using an AMD graphics card in Docker on TrueNAS with Portainer

A guide for any container that draws or computes with an AMD card, not just this game. Worked out on TrueNAS SCALE 24.10 with a Radeon RX 590 beside the processor's own Intel graphics.

**In short:** make sure TrueNAS isn't reserving the card for virtual machines, pass its `/dev/dri/renderD…` device to the container, and add the container's user to the group that owns the device.

It doesn't need ROCm, AMD's Pro driver or GPU settings on the Portainer app. The host supplies the kernel driver (`amdgpu`); the container supplies the graphics libraries (Mesa). It does need Linux, so TrueNAS CORE won't work.

## 1. Check that the host has the card

In the TrueNAS web page open **System > Shell** (not a container's console in Portainer) and run:

```bash
lspci -nnk | grep -EA3 'VGA|Display|3D'
for d in /sys/class/drm/renderD*; do echo "/dev/dri/${d##*/} vendor $(cat $d/device/vendor) group $(stat -c %g /dev/dri/${d##*/})"; done
```

You want `Kernel driver in use: amdgpu` under the AMD card, and a `renderD…` line with vendor `0x1002`:

| Vendor | Maker |
|---|---|
| `0x1002` | AMD |
| `0x8086` | Intel |
| `0x10de` | NVIDIA |

Note that line's device and group number. With two graphics devices, `renderD128` may well be the wrong one, and the numbers can change after a reboot or a hardware change.

## 2. If the AMD card has no `renderD…` device

The usual cause on TrueNAS is that the card is **isolated**, meaning reserved for virtual machines. The signs:

- `lspci` shows no `Kernel driver in use` line for the card, or shows `vfio-pci`
- `sudo dmesg | grep -i vfio` mentions the card's address
- only the Intel device appears in `/dev/dri`
- a stack that asks for the AMD device fails to deploy, but deploys without it

To release it:

1. Go to **System > Advanced Settings > Isolated GPU Device(s) > Configure**.
2. Remove the AMD card and save. If a virtual machine uses the card, take it out of that machine first.
3. Reboot. This interrupts apps and file shares.
4. Repeat step 1 of this guide.

If TrueNAS itself runs as a virtual machine, the card has to be passed through to it first.

## 3. Give the card to the container

Keep it in a second compose file, so the project still runs on machines without a card:

```yaml
# docker-compose.gpu.yml
services:
  my-service:            # same name as in docker-compose.yml
    devices:
      - "${RENDER_DEVICE:-/dev/dri/renderD128}:${RENDER_DEVICE:-/dev/dri/renderD128}"
    group_add:
      - "${RENDER_GID:?set it to the group number of the render device}"
```

- **Pass one device, not all of `/dev/dri`.** Otherwise a program may pick the Intel graphics.
- **`group_add` lets a normal user open the device**, so the container needs neither root nor `privileged`.

In Portainer, on a stack made with **Repository**:

| Field | Value |
|---|---|
| Compose path | `docker-compose.yml` |
| Additional paths | `docker-compose.gpu.yml` |
| Environment variable `RENDER_DEVICE` | the device from step 1, such as `/dev/dri/renderD129` |
| Environment variable `RENDER_GID` | its group number, such as `107` |

## 4. Put the graphics libraries in the image

For OpenGL on a Debian or Ubuntu image:

```dockerfile
RUN apt-get update \
 && apt-get install -y --no-install-recommends libegl1 libgles2 libgl1-mesa-dri \
 && rm -rf /var/lib/apt/lists/*
```

The card must be known to the image's Mesa version. Debian 12 has Mesa 22.3, which is fine for the RX 400 and 500 series. For cards newer than that, prefer Debian 13 (Mesa 25).

To draw without a screen in Chromium, start it with `--headless --use-angle=gl-egl --ignore-gpu-blocklist`.

## 5. Check that it is really used

Programs quietly fall back to the processor when they can't open the card, so look at the renderer's name rather than trusting that it runs. `AMD` or `Radeon` is the card. `llvmpipe`, `softpipe` or `SwiftShader` is the processor.

It pays to have a program log this name when it starts, as this game does. For any other image with `libegl1` and `libgl1-mesa-dri`, `eglinfo -B` from the `mesa-utils` package prints it.

## When it doesn't work

| Symptom | Likely cause |
|---|---|
| `error gathering device information … no such file or directory` | `RENDER_DEVICE` doesn't exist on the host: step 1, then step 2 |
| `required variable RENDER_GID is missing` | The variable isn't set on the stack |
| Runs, but on `llvmpipe` | Wrong `RENDER_GID`, or Mesa in the image is too old for the card |
| Works, then fails after a reboot | The `renderD…` number changed: repeat step 1 |
| `pull access denied` for an image the stack builds itself | Turn off **Re-pull image** in Portainer |
| `port is already allocated` | Another app uses the port |

[`scripts/gpu-check.sh`](../scripts/gpu-check.sh) automates steps 1 and 2 on any host, and prints the two values for Portainer:

```bash
curl -fsSL https://raw.githubusercontent.com/chriswelland-svg/momentum-ctf/main/scripts/gpu-check.sh -o /tmp/gpu-check.sh && sudo bash /tmp/gpu-check.sh
```
