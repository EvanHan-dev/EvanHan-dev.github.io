"""Python 3.12: four-byte big-endian length, 1..65536 payload bytes."""
import struct

MAX_PAYLOAD = 65536


class InvalidFrame(ValueError):
    pass


class TruncatedFrame(EOFError):
    pass


def encode_frame(payload):
    if not isinstance(payload, bytes) or not 1 <= len(payload) <= MAX_PAYLOAD:
        raise InvalidFrame("Payload must contain 1..65536 bytes")
    return struct.pack("!I", len(payload)) + payload


def _read_exact(peer, count, *, allow_eof=False):
    data = bytearray()
    while len(data) < count:
        chunk = peer.recv(count - len(data))
        if not chunk:
            if allow_eof and not data:
                return None
            raise TruncatedFrame(f"Expected {count} bytes, received {len(data)}")
        data.extend(chunk)
    return bytes(data)


def read_frame(peer):
    """Return one payload, or None for EOF before the next header starts.

    The caller sets time limits and closes the connection on framing errors
    or timeout; partially consumed frames must not be retried on this stream.
    """
    header = _read_exact(peer, 4, allow_eof=True)
    if header is None:
        return None
    length = struct.unpack("!I", header)[0]
    if not 1 <= length <= MAX_PAYLOAD:
        raise InvalidFrame("Length outside 1..65536 bytes")
    return _read_exact(peer, length)
