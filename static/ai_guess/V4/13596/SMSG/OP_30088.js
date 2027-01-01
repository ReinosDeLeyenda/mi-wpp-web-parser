window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_30088", {
  opcode: "OP_30088",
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
      title: "SMSG_PET_UPDATE_COMBO_POINTS [30088 / 0x7588] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
