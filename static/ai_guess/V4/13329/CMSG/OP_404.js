window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_404", {
  opcode: "OP_404",
  guessedName: "CMSG_QUEST_LOG_REMOVE_QUEST",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_QUEST_LOG_REMOVE_QUEST [404 / 0x0194] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
