import socket
import struct
import sys
import unittest
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "public/examples"))
from tcp_framing import InvalidFrame, TruncatedFrame, encode_frame, read_frame


class ChunkedReceiver:
    """Deterministic recv boundaries, honoring recv's requested maximum."""
    def __init__(self, chunks):
        self.chunks = deque(chunk for chunk in chunks if chunk)
        self.calls = 0

    def recv(self, count):
        self.calls += 1
        if not self.chunks:
            return b""
        chunk = self.chunks.popleft()
        if len(chunk) > count:
            self.chunks.appendleft(chunk[count:])
        return chunk[:count]


class FramingTests(unittest.TestCase):
    def test_every_two_part_split(self):
        payload = "안녕 TCP".encode("utf-8")
        wire = encode_frame(payload)
        for split in range(len(wire) + 1):
            with self.subTest(split=split):
                peer = ChunkedReceiver([wire[:split], wire[split:]])
                self.assertEqual(read_frame(peer), payload)
                self.assertIsNone(read_frame(peer))

    def test_one_byte_reads_preserve_utf8(self):
        payload = "한글".encode("utf-8")
        peer = ChunkedReceiver([bytes([value]) for value in encode_frame(payload)])
        self.assertEqual(read_frame(peer).decode("utf-8"), "한글")

    def test_coalesced_frames_stay_separate(self):
        peer = ChunkedReceiver([encode_frame(b"ABC") + encode_frame(b"DEF")])
        self.assertEqual(read_frame(peer), b"ABC")
        self.assertEqual(read_frame(peer), b"DEF")
        self.assertIsNone(read_frame(peer))

    def test_clean_eof(self):
        self.assertIsNone(read_frame(ChunkedReceiver([])))

    def test_partial_header_is_truncated(self):
        header = encode_frame(b"ABC")[:4]
        for length in range(1, 4):
            with self.subTest(length=length), self.assertRaises(TruncatedFrame):
                read_frame(ChunkedReceiver([header[:length]]))

    def test_partial_body_is_truncated(self):
        wire = encode_frame(b"ABC")
        for length in range(4, len(wire)):
            with self.subTest(length=length), self.assertRaises(TruncatedFrame):
                read_frame(ChunkedReceiver([wire[:length]]))

    def test_invalid_header_is_rejected_before_body_read(self):
        for length in [0, 65537, 0xFFFFFFFF]:
            peer = ChunkedReceiver([struct.pack("!I", length), b"unread body"])
            with self.subTest(length=length), self.assertRaises(InvalidFrame):
                read_frame(peer)
            self.assertEqual(peer.calls, 1)

    def test_maximum_and_writer_validation(self):
        payload = b"x" * 65536
        self.assertEqual(read_frame(ChunkedReceiver([encode_frame(payload)])), payload)
        for invalid in [b"", b"x" * 65537, "text"]:
            with self.subTest(size=len(invalid)), self.assertRaises(InvalidFrame):
                encode_frame(invalid)

    def test_timeout_is_not_eof(self):
        class TimedOut:
            def recv(self, count):
                raise TimeoutError("simulated idle timeout")
        with self.assertRaises(TimeoutError):
            read_frame(TimedOut())

    def test_loopback_stream(self):
        messages = [b"ABC", "한글".encode("utf-8"), b"DEF"]
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as listener:
            listener.bind(("127.0.0.1", 0))
            listener.listen(1)
            listener.settimeout(2)
            def receive():
                peer, _ = listener.accept()
                with peer:
                    peer.settimeout(2)
                    results = []
                    while (payload := read_frame(peer)) is not None:
                        results.append(payload)
                    return results
            with ThreadPoolExecutor(max_workers=1) as pool:
                result = pool.submit(receive)
                with socket.create_connection(listener.getsockname(), timeout=2) as client:
                    wire = b"".join(encode_frame(item) for item in messages)
                    client.sendall(wire[:2])
                    client.sendall(wire[2:])
                    client.shutdown(socket.SHUT_WR)
                self.assertEqual(result.result(timeout=5), messages)


if __name__ == "__main__":
    unittest.main()
