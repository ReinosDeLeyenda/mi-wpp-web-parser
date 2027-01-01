window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_59820", {
  opcode: "OP_59820",
  guessedName: "CMSG_CALENDAR_ARENA_TEAM",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Unk Int32 1", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_CALENDAR_ARENA_TEAM [59820 / 0xE9AC] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
