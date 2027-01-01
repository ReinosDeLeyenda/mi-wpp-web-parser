window.WPP_AI_GUESS.register("V4", "15595", "CMSG", "OP_3606", {
  opcode: "OP_3606",
  guessedName: "CMSG_ARENA_TEAM_LEAVE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Arena Team Id", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_ARENA_TEAM_LEAVE [3606 / 0x0E16] (V4 / Build 15595 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
