window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_5296", {
  opcode: "OP_5296",
  guessedName: "SMSG_MOVE_SPLINE_SET_PITCH_RATE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["GUID", pg_9.formatted]); off = pg_9.offset;
    if (off + 4 > bytes.length) return null;
    fields.push(["Amount", ${readF32(bytes, off).toFixed(4)}]); off += 4;
    return {
      title: "SMSG_MOVE_SPLINE_SET_PITCH_RATE [5296 / 0x14B0] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
