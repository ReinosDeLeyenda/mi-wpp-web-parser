window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_9164", {
  opcode: "OP_9164",
  guessedName: "CMSG_CORPSE_MAP_POSITION_QUERY",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Low GUID", ${readI32(bytes, off)}]); off += 4;
    return {
      title: "CMSG_CORPSE_MAP_POSITION_QUERY [9164 / 0x23CC] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
