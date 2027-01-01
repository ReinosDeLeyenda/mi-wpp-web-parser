window.WPP_AI_GUESS.register("V4", "14333", "CMSG", "OP_58918", {
  opcode: "OP_58918",
  guessedName: "CMSG_CORPSE_MAP_POSITION_QUERY",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Low GUID", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_CORPSE_MAP_POSITION_QUERY [58918 / 0xE626] (V4 / Build 14333 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
