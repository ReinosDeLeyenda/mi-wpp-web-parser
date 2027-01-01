window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_19953", {
  opcode: "OP_19953",
  guessedName: "CMSG_ARENA_TEAM_LEAVE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Arena Team Id", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_ARENA_TEAM_LEAVE [19953 / 0x4DF1] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
