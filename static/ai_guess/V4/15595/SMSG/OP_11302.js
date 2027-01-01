window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_11302", {
  opcode: "OP_11302",
  guessedName: "SMSG_UNIT_HEALTH_FREQUENT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["Guid", pg_9.formatted]); off = pg_9.offset;
    if (off + 4 > bytes.length) return null;
    fields.push(["New Health Value", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_UNIT_HEALTH_FREQUENT [11302 / 0x2C26] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
