window.WPP_AI_GUESS.register("V5", "16650", "SMSG", "OP_1281", {
  opcode: "OP_1281",
  guessedName: "SMSG_CACHE_VERSION",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Version", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_CACHE_VERSION [1281 / 0x0501] (V5 / Build 16650 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
