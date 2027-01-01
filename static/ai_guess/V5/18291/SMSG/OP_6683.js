window.WPP_AI_GUESS.register("V5", "18291", "SMSG", "OP_6683", {
  opcode: "OP_6683",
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
      title: "SMSG_CONVERT_RUNE [6683 / 0x1A1B] (V5 / Build 18291 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
