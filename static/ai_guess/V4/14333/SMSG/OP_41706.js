window.WPP_AI_GUESS.register("V4", "14333", "SMSG", "OP_41706", {
  opcode: "OP_41706",
  guessedName: "SMSG_CONVERT_RUNE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Index", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["New Rune Type", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_CONVERT_RUNE [41706 / 0xA2EA] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
