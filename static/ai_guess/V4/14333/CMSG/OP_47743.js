window.WPP_AI_GUESS.register("V4", "14333", "CMSG", "OP_47743", {
  opcode: "OP_47743",
  guessedName: "CMSG_CALENDAR_ARENA_TEAM",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Unk Int32 1", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_CALENDAR_ARENA_TEAM [47743 / 0xBA7F] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
