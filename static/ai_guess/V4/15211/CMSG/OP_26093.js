window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_26093", {
  opcode: "OP_26093",
  guessedName: "CMSG_PUSH_QUEST_TO_PARTY",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Entry", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_PUSH_QUEST_TO_PARTY [26093 / 0x65ED] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
