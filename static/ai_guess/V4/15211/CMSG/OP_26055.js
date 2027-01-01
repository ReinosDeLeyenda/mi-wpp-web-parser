window.WPP_AI_GUESS.register("V4", "15211", "CMSG", "OP_26055", {
  opcode: "OP_26055",
  guessedName: "CMSG_BUG",
  parse(bytes) {
    const { readU32, readI32, readU16, readF32, readPackedGuid, readFullGuid } = window.WPP_AI_GUESS.helpers;
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let off = 0;
    const fields = [];
    if (off + 4 > bytes.length) return null;
    fields.push(["Suggestion", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    if (off + 4 > bytes.length) return null;
    fields.push(["Content Lenght", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    let sEnd_12 = off; while (sEnd_12 < bytes.length && bytes[sEnd_12] !== 0) sEnd_12++;
    if (sEnd_13 >= bytes.length) return null;
    fields.push(["Content", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_14))]); off = sEnd_14 + 1;
    if (off + 4 > bytes.length) return null;
    fields.push(["Text Lenght", ${readU32(bytes, off)} (0x${readU32(bytes, off).toString(16).toUpperCase().padStart(8, '0')})]); off += 4;
    let sEnd_17 = off; while (sEnd_17 < bytes.length && bytes[sEnd_17] !== 0) sEnd_17++;
    if (sEnd_18 >= bytes.length) return null;
    fields.push(["Text", new TextDecoder('utf-8').decode(bytes.slice(off, sEnd_19))]); off = sEnd_19 + 1;
    return {
      title: "CMSG_BUG [26055 / 0x65C7] (V4 / Build 15211 - WPP Verified)",
      consumed: ${off} /  bytes,
      fields
    };
  }
});
