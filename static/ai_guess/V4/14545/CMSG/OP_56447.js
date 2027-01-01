window.WPP_AI_GUESS.register("V4", "14545", "CMSG", "OP_56447", {
  opcode: "OP_56447",
  guessedName: "CMSG_CORPSE_MAP_POSITION_QUERY",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Low GUID", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_CORPSE_MAP_POSITION_QUERY [56447 / 0xDC7F] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
