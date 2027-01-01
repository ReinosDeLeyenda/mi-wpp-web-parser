window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_3205", {
  opcode: "OP_3205",
  guessedName: "SMSG_VOICE_CHAT_STATUS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Status", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_VOICE_CHAT_STATUS [3205 / 0x0C85] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
