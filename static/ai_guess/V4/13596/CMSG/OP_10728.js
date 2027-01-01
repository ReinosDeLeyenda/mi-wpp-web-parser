window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_10728", {
  opcode: "OP_10728",
  guessedName: "CMSG_PUSH_QUEST_TO_PARTY",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Entry", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_PUSH_QUEST_TO_PARTY [10728 / 0x29E8] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
