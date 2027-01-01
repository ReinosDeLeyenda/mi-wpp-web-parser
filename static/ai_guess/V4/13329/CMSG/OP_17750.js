window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_17750", {
  opcode: "OP_17750",
  guessedName: "CMSG_ARENA_TEAM_LEAVE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Arena Team Id", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_ARENA_TEAM_LEAVE [17750 / 0x4556] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
