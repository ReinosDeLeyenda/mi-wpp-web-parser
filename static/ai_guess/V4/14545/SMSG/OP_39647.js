window.WPP_AI_GUESS.register("V4", "14545", "SMSG", "OP_39647", {
  opcode: "OP_39647",
  guessedName: "SMSG_VOICE_CHAT_STATUS",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Status", ${bytes[off]}]); off += 1;
    return {
      title: "SMSG_VOICE_CHAT_STATUS [39647 / 0x9ADF] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
