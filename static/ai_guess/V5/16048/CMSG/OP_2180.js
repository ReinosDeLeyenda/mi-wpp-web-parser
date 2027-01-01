window.WPP_AI_GUESS.register("V5", "16048", "CMSG", "OP_2180", {
  opcode: "OP_2180",
  guessedName: "CMSG_QUERY_CREATURE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Entry", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_QUERY_CREATURE [2180 / 0x0884] (V5 / Build 16048 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
