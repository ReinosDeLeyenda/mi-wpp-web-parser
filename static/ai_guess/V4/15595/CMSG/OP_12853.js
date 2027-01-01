window.WPP_AI_GUESS.register("V4", "15595", "CMSG", "OP_12853", {
  opcode: "OP_12853",
  guessedName: "CMSG_GUILD_SET_FOCUSED_ACHIEVEMENT",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["AchievementID", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_GUILD_SET_FOCUSED_ACHIEVEMENT [12853 / 0x3235] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
