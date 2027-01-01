window.WPP_AI_GUESS.register("V5", "16309", "CMSG", "OP_645", {
  opcode: "OP_645",
  guessedName: "CMSG_QUERY_CREATURE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Entry", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_QUERY_CREATURE [645 / 0x0285] (V5 / Build 16309 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
