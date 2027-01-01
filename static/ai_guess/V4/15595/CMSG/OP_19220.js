window.WPP_AI_GUESS.register("V4", "15595", "CMSG", "OP_19220", {
  opcode: "OP_19220",
  guessedName: "CMSG_PUSH_QUEST_TO_PARTY",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Entry", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_PUSH_QUEST_TO_PARTY [19220 / 0x4B14] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
