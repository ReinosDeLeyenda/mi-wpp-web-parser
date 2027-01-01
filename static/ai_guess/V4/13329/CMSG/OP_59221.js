window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_59221", {
  opcode: "OP_59221",
  guessedName: "CMSG_PUSH_QUEST_TO_PARTY",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Entry", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_PUSH_QUEST_TO_PARTY [59221 / 0xE755] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
