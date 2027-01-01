window.WPP_AI_GUESS.register("V5", "16981", "SMSG", "OP_5257", {
  opcode: "OP_5257",
  guessedName: "SMSG_CACHE_VERSION",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Version", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_CACHE_VERSION [5257 / 0x1489] (V5 / Build 16981 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
