#!/usr/bin/env bash
# Finds out why the game isn't using an AMD graphics card. Run it on the Docker host as root.
# It changes nothing: the only things it starts are short-lived test containers.
IMAGE=momentum-ctf:latest
TEST=momentum-gpu-check
say() { printf '\n== %s\n' "$*"; }
finish() { printf '\n>>> RESULT: %s\n' "$*"; exit; }
[ "$(id -u)" = 0 ] || finish "Run it with sudo."

say "System"
cat /etc/version 2>/dev/null; uname -r
lspci -nnk 2>/dev/null | grep -EA3 'VGA|Display|3D'

say "Graphics devices"
ls -l /dev/dri 2>&1
DEVICE=${DEVICE:-}
for d in /sys/class/drm/renderD*; do
  [ -e "$d/device/vendor" ] || continue
  vendor=$(cat "$d/device/vendor")
  echo "$(basename "$d") vendor $vendor driver $(basename "$(readlink -f "$d/device/driver")")"
  if [ -z "$DEVICE" ] && [ "$vendor" = 0x1002 ]; then DEVICE=/dev/dri/$(basename "$d"); fi
done
if [ -z "$DEVICE" ]; then
  dmesg 2>/dev/null | grep -iE 'amdgpu|vfio' | tail -15
  if lspci -nnk 2>/dev/null | grep -A3 '\[1002:' | grep -q 'in use: vfio-pci'; then
    finish "TrueNAS has reserved the AMD card for virtual machines. Remove it from System > Advanced Settings > Isolated GPU Devices, then reboot."
  fi
  finish "The AMD driver has not made the card available. Send all of this output."
fi
GID=$(stat -c %g "$DEVICE")

say "What the running game was given"
ID=$(docker ps -q --filter "ancestor=$IMAGE" | head -1)
GIVEN=none
if [ -n "$ID" ]; then
  GIVEN=$(docker inspect -f '{{range .HostConfig.Devices}}{{.PathOnHost}} {{end}}' "$ID")
  echo "devices: ${GIVEN:-none}"
  echo "groups:  $(docker inspect -f '{{.HostConfig.GroupAdd}}' "$ID")"
  docker logs "$ID" 2>&1 | grep Renderer | tail -3
else
  echo "no running container uses $IMAGE"
fi
docker image inspect "$IMAGE" >/dev/null 2>&1 || finish "The image $IMAGE is not here. Deploy the stack once, then run this again."

# Start the game directly on the card and print what it draws with.
try() {
  docker rm -f "$TEST" >/dev/null 2>&1
  docker run -d --name "$TEST" --cap-drop ALL --device "$DEVICE" --group-add "$GID" "$@" "$IMAGE" >/dev/null || return
  for _ in $(seq 40); do
    docker logs "$TEST" 2>&1 | grep -q 'Renderer ready\|Renderer stopped' && break
    sleep 0.5
  done
  LOG=$(docker logs "$TEST" 2>&1)
  docker rm -f "$TEST" >/dev/null 2>&1
  echo "$LOG" | tail -12
}
on_card() { echo "$LOG" | grep 'Renderer ready' | grep -qiE 'AMD|Radeon'; }

say "Test: the game on $DEVICE, group $GID"
LOG=; try
if on_card; then
  case " $GIVEN " in
    *" $DEVICE "*) finish "The card works, and the running game has it. Restart the stack and check its log." ;;
  esac
  finish "The card works. The stack just isn't passing it on. In Portainer set Additional paths: docker-compose.gpu.yml, RENDER_DEVICE=$DEVICE, RENDER_GID=$GID"
fi
say "Test again as root"
LOG=; try --user root
on_card && finish "The card works only as root, so this is a permission problem. Send all of this output."
finish "The container has the card but can't draw with it. Send all of this output."
