window.WPP_AI_GUESS.register("V4", "14333", "SMSG", "OP_41702", {
  opcode: "OP_41702",
  guessedName: "SMSG_PET_UPDATE_COMBO_POINTS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["Guid 1", pg_9.formatted]); off = pg_9.offset;
    const pg_10 = readPackedGuid(bytes, off); if (!pg_10) return null;
    fields.push(["Guid 2", pg_11.formatted]); off = pg_11.offset;
    if (off + 1 > bytes.length) return null;
    fields.push(["Combo points", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_PET_UPDATE_COMBO_POINTS [41702 / 0xA2E6] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
