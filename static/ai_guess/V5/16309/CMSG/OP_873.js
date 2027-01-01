window.WPP_AI_GUESS.register("V5", "16309", "CMSG", "OP_873", {
  opcode: "OP_873",
  guessedName: "CMSG_CALENDAR_ARENA_TEAM",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Unk Int32 1", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_CALENDAR_ARENA_TEAM [873 / 0x0369] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
