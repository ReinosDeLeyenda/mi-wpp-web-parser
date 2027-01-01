window.WPP_AI_GUESS.register("V4", "13596", "SMSG", "OP_26272", {
  opcode: "OP_26272",
  guessedName: "SMSG_ITEM_ENCHANT_TIME_UPDATE",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    const fg_8 = readFullGuid(bytes, off); if (!fg_8) return null;
    fields.push(["Item GUID", fg_9.formatted]); off = fg_9.offset;
    if (off + 4 > bytes.length) return null;
    fields.push(["Slot", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Duration", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    const fg_14 = readFullGuid(bytes, off); if (!fg_14) return null;
    fields.push(["Player GUID", fg_15.formatted]); off = fg_15.offset;
    return {
      title: "SMSG_ITEM_ENCHANT_TIME_UPDATE [26272 / 0x66A0] (V4 / Build 13596 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
