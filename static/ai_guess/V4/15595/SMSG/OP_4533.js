window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_4533", {
  opcode: "OP_4533",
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
      title: "SMSG_WEEKLY_SPELL_USAGE_UPDATE [4533 / 0x11B5] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
