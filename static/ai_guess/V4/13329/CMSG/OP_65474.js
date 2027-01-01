window.WPP_AI_GUESS.register("V4", "13329", "CMSG", "OP_65474", {
  opcode: "OP_65474",
  guessedName: "CMSG_ITEM_TEXT_QUERY",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Item Guid", fg_9.formatted]); off = fg_9.offset;
    return {
      title: "CMSG_ITEM_TEXT_QUERY [65474 / 0xFFC2] (V4 / Build 13329 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
