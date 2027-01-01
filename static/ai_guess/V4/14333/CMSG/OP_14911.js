window.WPP_AI_GUESS.register("V4", "14333", "CMSG", "OP_14911", {
  opcode: "OP_14911",
  guessedName: "CMSG_QUEST_LOG_REMOVE_QUEST",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_QUEST_LOG_REMOVE_QUEST [14911 / 0x3A3F] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
