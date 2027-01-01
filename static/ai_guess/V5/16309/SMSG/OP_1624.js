window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_1624", {
  opcode: "OP_1624",
  guessedName: "SMSG_WEEKLY_SPELL_USAGE_UPDATE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Category", ${readI32(bytes, off)}]); off += 4;
    if (off + 1 > bytes.length) return null;
    fields.push(["Uses", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_WEEKLY_SPELL_USAGE_UPDATE [1624 / 0x0658] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
