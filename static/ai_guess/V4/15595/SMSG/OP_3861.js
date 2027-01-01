window.WPP_AI_GUESS.register("V4", "15595", "SMSG", "OP_3861", {
  opcode: "OP_3861",
  guessedName: "SMSG_VOICE_CHAT_STATUS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Status", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_VOICE_CHAT_STATUS [3861 / 0x0F15] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
