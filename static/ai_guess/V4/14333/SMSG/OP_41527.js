window.WPP_AI_GUESS.register("V4", "14333", "SMSG", "OP_41527", {
  opcode: "OP_41527",
  guessedName: "SMSG_CACHE_VERSION",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Version", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_CACHE_VERSION [41527 / 0xA237] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
