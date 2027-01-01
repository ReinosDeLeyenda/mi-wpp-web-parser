window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_1162", {
  opcode: "OP_1162",
  guessedName: "CMSG_REMOVE_GLYPH",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["GlyphSlot", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_REMOVE_GLYPH [1162 / 0x048A] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
