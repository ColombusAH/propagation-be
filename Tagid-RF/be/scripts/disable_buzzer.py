import socket
import struct
import time
import sys

# Configuration
LISTEN_IP = "0.0.0.0"
LISTEN_PORT = 4001

def calculate_crc16(data: bytes) -> int:
    PRESET_VALUE = 0xFFFF
    POLYNOMIAL = 0x8408
    crc_value = PRESET_VALUE
    for byte in data:
        crc_value ^= byte
        for _ in range(8):
            if crc_value & 0x0001:
                crc_value = (crc_value >> 1) ^ POLYNOMIAL
            else:
                crc_value = crc_value >> 1
    return crc_value

def build_command(cmd_code: int, data: bytes = b"", addr: int = 0xFF) -> bytes:
    head = 0xCF
    frame_body = struct.pack(">BBBB", head, addr, (cmd_code >> 8) & 0xFF, cmd_code & 0xFF)
    frame_body += struct.pack("B", len(data))
    frame_body += data
    crc = calculate_crc16(frame_body)
    return frame_body + struct.pack("<H", crc)

def wait_for_response(client, expected_cmd, timeout=3.0):
    client.settimeout(timeout)
    start_time = time.time()
    buffer = b""
    try:
        while time.time() - start_time < timeout:
            chunk = client.recv(4096)
            if not chunk:
                break
            buffer += chunk

            while len(buffer) >= 6:
                if buffer[0] != 0xCF:
                    idx = buffer.find(b"\xcf", 1)
                    if idx != -1:
                        buffer = buffer[idx:]
                    else:
                        buffer = b""
                    continue

                length = buffer[4]
                if len(buffer) < 7 + length:
                    break

                frame = buffer[: 7 + length]
                buffer = buffer[7 + length :]

                cmd = (frame[2] << 8) | frame[3]
                status = frame[5]
                data = frame[6:-2]

                if cmd == expected_cmd:
                    return True, status, data
                elif cmd == 0x0082:
                    continue

    except socket.timeout:
        return False, "Timeout", None
    return False, "Not Found", None

def main():
    print("=== DISABLE READER AUTOMATIC BUZZER ===")
    print(f"Listening on {LISTEN_IP}:{LISTEN_PORT}...")

    server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    
    try:
        server.bind((LISTEN_IP, LISTEN_PORT))
        server.listen(1)
    except Exception as e:
        print(f"Failed to bind to port {LISTEN_PORT}. Is tag_listener_server.py running?")
        sys.exit(1)

    try:
        conn, addr = server.accept()
        print(f"\n[+] Connected: {addr[0]}")

        # 1. Stop first
        print("\n1. Sending STOP (0x0050)...")
        conn.send(build_command(0x0050))
        success, status, _ = wait_for_response(conn, 0x0050)
        if success:
            print("   ✅ Stopped.")
        else:
            print("   ⚠️ Stop Failed.")

        time.sleep(1.0)

        # 2. Read Current Params (0x0072)
        print("\n2. Reading Current Params (0x0072)...")
        conn.send(build_command(0x0072))
        success, status, data = wait_for_response(conn, 0x0072, timeout=5.0)

        if success and data:
            print(f"   ✅ Current Data ({len(data)} bytes): {data.hex().upper()}")

            if len(data) >= 24:
                buzzer_time = data[23]
                print(f"   📊 Current Buzzer Time: {buzzer_time}")
            else:
                print("   ❌ Invalid params format.")
                sys.exit(1)
        else:
            print(f"   ❌ Read Failed (Status: {status})")
            sys.exit(1)

        time.sleep(0.5)

        # 3. Set New Params (0x0071)
        print("\n3. Setting New Params (disabling buzzer)...")

        new_params = bytearray(data)
        new_params[23] = 0x00  # BuzzerTime = 0 (Disable)

        print(f"   📝 New Data: {bytes(new_params).hex().upper()}")
        print(f"   🔧 BuzzerTime: 0x00 (Disabled)")

        conn.send(build_command(0x0071, bytes(new_params)))
        success, status, data = wait_for_response(conn, 0x0071, timeout=5.0)

        if success and status == 0x00:
            print(f"   ✅ SUCCESS! Buzzer disabled.")
        else:
            print(f"   ❌ Failed to set params (Status: {status})")

        time.sleep(0.5)

        # 4. Verify New Params
        print("\n4. Verifying New Params (0x0072)...")
        conn.send(build_command(0x0072))
        success, status, data = wait_for_response(conn, 0x0072, timeout=5.0)

        if success and data and len(data) >= 24:
            buzzer_time = data[23]
            print(f"   📊 Verified Buzzer Time: {buzzer_time}")

            if buzzer_time == 0:
                print("\n   🎉 SUCCESS! Automatic Buzzer is now DISABLED!")
                print("   The reader will only beep when triggered by the theft detection system.")
        else:
            print(f"   ⚠️ Verify Failed.")

        print("\n5. Power cycle the reader and restart your server!")

    finally:
        try:
            conn.close()
        except:
            pass
        server.close()

if __name__ == "__main__":
    main()
