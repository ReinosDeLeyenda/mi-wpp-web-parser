window.WPP_AI_GUESS.register("V5", "16309", "SMSG", "OP_1273", {
  opcode: "OP_1273",
  guessedName: "SMSG_GUILD_CHALLENGE_COMPLETED",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["ChallengeType", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["CurrentCount", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["MaxCount", ${readI32(bytes, off)}]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["GoldAwarded", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "SMSG_GUILD_CHALLENGE_COMPLETED [1273 / 0x04F9] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
