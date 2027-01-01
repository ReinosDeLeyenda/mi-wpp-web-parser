window.WPP_AI_GUESS.register("V4", "14333", "SMSG", "OP_48755", {
  opcode: "OP_48755",
  guessedName: "SMSG_UPDATE_COMBO_POINTS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const pg_8 = readPackedGuid(bytes, off); if (!pg_8) return null;
    fields.push(["GUID", pg_9.formatted]); off = pg_9.offset;
    if (off + 1 > bytes.length) return null;
    fields.push(["Combo Points", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_UPDATE_COMBO_POINTS [48755 / 0xBE73] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
