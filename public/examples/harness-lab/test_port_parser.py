import unittest

from port_parser import parse_port


class PortParserTests(unittest.TestCase):
    def test_valid_boundaries(self):
        for raw, expected in [("1", 1), ("8080", 8080), ("65535", 65535)]:
            self.assertEqual(parse_port(raw), expected)

    def test_outer_whitespace_and_leading_zero(self):
        self.assertEqual(parse_port(" \t0080\n"), 80)

    def test_out_of_range(self):
        for raw in ["0", "65536"]:
            with self.subTest(raw=raw), self.assertRaises(ValueError):
                parse_port(raw)

    def test_ascii_digits_only(self):
        for raw in ["+80", "-80", "8_0", "８０", "٨٠", "8 0", "80.0"]:
            with self.subTest(raw=raw), self.assertRaises(ValueError):
                parse_port(raw)

    def test_empty_input(self):
        for raw in ["", " \t\n"]:
            with self.assertRaises(ValueError):
                parse_port(raw)

    def test_non_string_input(self):
        for raw in [80, None, True, b"80"]:
            with self.subTest(raw=raw), self.assertRaises(TypeError):
                parse_port(raw)


if __name__ == "__main__":
    unittest.main()
