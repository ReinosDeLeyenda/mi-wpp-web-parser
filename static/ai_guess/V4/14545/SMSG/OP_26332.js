window.WPP_AI_GUESS.register("V4", "14545", "SMSG", "OP_26332", {
  opcode: "OP_26332",
  guessedName: "SMSG_BATTLEFIELD_MGR_ENTERING",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 1 > bytes.length) return null;
    fields.push(["Unk", ${bytes[off]}]); off += 1;
    const fg_10 = readFullGuid(bytes, off); if (!fg_10) return null;
    fields.push(["BG Guid", fg_11.formatted]); off = fg_11.offset;
    return {
      title: "SMSG_BATTLEFIELD_MGR_ENTERING [26332 / 0x66DC] (V4 / Build 14545 - WPP Fork)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
