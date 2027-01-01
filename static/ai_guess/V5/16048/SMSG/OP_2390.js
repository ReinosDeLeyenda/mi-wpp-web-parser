window.WPP_AI_GUESS.register("V5", "16048", "SMSG", "OP_2390", {
  opcode: "OP_2390",
  guessedName: "SMSG_CACHE_VERSION",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Version", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_CACHE_VERSION [2390 / 0x0956] (V5 / Build 16048 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
