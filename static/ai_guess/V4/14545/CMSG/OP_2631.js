window.WPP_AI_GUESS.register("V4", "14545", "CMSG", "OP_2631", {
  opcode: "OP_2631",
  guessedName: "CMSG_PUSH_QUEST_TO_PARTY",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Entry", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_PUSH_QUEST_TO_PARTY [2631 / 0x0A47] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
