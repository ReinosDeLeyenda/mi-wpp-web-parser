window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_403", {
  opcode: "OP_403",
  guessedName: "CMSG_QUEST_LOG_SWAP_QUEST",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot 1", ${bytes[off]}]); off += 1;
    if (off + 1 > bytes.length) return null;
    fields.push(["Slot 2", ${bytes[off]}]); off += 1;
    return {
      title: "CMSG_QUEST_LOG_SWAP_QUEST [403 / 0x0193] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
