window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_1145", {
  opcode: "OP_1145",
  guessedName: "CMSG_REQUEST_VEHICLE_SWITCH_SEAT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["Vehicle", pg_9.formatted]); off = pg_9.offset;
    if (off + 1 > bytes.length) return null;
    fields.push(["SeatIndex", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_REQUEST_VEHICLE_SWITCH_SEAT [1145 / 0x0479] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
