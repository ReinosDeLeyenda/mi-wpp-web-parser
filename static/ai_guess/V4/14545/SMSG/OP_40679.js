window.WPP_AI_GUESS.register("V4", "14545", "SMSG", "OP_40679", {
  opcode: "OP_40679",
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
      title: "SMSG_CONVERT_RUNE [40679 / 0x9EE7] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
