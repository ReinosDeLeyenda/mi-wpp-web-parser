window.WPP_AI_GUESS.register("V5", "17359", "CMSG", "OP_5079", {
  opcode: "OP_5079",
  guessedName: "CMSG_UNKNOWN_5079",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Unk1 Int32", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_UNKNOWN_5079 [5079 / 0x13D7] (V5 / Build 17359 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
