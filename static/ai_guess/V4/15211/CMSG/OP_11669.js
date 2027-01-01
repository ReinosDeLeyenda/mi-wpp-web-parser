window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_11669", {
  opcode: "OP_11669",
  guessedName: "CMSG_CALENDAR_ARENA_TEAM",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Unk Int32 1", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_CALENDAR_ARENA_TEAM [11669 / 0x2D95] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
