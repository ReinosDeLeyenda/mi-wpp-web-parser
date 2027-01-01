window.WPP_AI_GUESS.register("V4", "13596", "CMSG", "OP_62080", {
  opcode: "OP_62080",
  guessedName: "CMSG_ITEM_TEXT_QUERY",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Item Guid", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "CMSG_ITEM_TEXT_QUERY [62080 / 0xF280] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
