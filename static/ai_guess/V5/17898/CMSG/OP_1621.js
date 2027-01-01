window.WPP_AI_GUESS.register("V5", "17898", "CMSG", "OP_1621", {
  opcode: "OP_1621",
  guessedName: "CMSG_QUEST_LOG_REMOVE_QUEST",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_QUEST_LOG_REMOVE_QUEST [1621 / 0x0655] (V5 / Build 17898 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
