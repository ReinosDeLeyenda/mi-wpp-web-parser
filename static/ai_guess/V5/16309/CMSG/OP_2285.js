window.WPP_AI_GUESS.register("V5", "16309", "CMSG", "OP_2285", {
  opcode: "OP_2285",
  guessedName: "CMSG_ARENA_TEAM_LEAVE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Arena Team Id", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_ARENA_TEAM_LEAVE [2285 / 0x08ED] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
