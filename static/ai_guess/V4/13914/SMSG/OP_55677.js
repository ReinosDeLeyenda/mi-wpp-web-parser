window.WPP_AI_GUESS.register("V4", "13914", "SMSG", "OP_55677", {
  opcode: "OP_55677",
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
      title: "SMSG_PET_UPDATE_COMBO_POINTS [55677 / 0xD97D] (V4 / Build 13914 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
