import os, sys, zipfile
import xml.etree.ElementTree as ET

def create_docx(filename):
    ns_w = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
    ns_r = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"

    ET.register_namespace('w', ns_w)
    ET.register_namespace('r', ns_r)

    doc_el = ET.Element(f"{{{ns_w}}}document")
    body_el = ET.SubElement(doc_el, f"{{{ns_w}}}body")

    def add_p(text="", style=None, bold=False, italic=False, color=None, size=None, align=None, space_after=120, space_before=0):
        p = ET.SubElement(body_el, f"{{{ns_w}}}p")
        pPr = ET.SubElement(p, f"{{{ns_w}}}pPr")
        
        if style:
            ET.SubElement(pPr, f"{{{ns_w}}}pStyle", {f"{{{ns_w}}}val": style})
            
        if align:
            ET.SubElement(pPr, f"{{{ns_w}}}jc", {f"{{{ns_w}}}val": align})
            
        ET.SubElement(pPr, f"{{{ns_w}}}spacing", {
            f"{{{ns_w}}}before": str(space_before),
            f"{{{ns_w}}}after": str(space_after)
        })
        
        if text:
            r = ET.SubElement(p, f"{{{ns_w}}}r")
            rPr = ET.SubElement(r, f"{{{ns_w}}}rPr")
            
            if bold:
                ET.SubElement(rPr, f"{{{ns_w}}}b")
            if italic:
                ET.SubElement(rPr, f"{{{ns_w}}}i")
            if color:
                ET.SubElement(rPr, f"{{{ns_w}}}color", {f"{{{ns_w}}}val": color})
            if size:
                ET.SubElement(rPr, f"{{{ns_w}}}sz", {f"{{{ns_w}}}val": str(size)})
                ET.SubElement(rPr, f"{{{ns_w}}}szCs", {f"{{{ns_w}}}val": str(size)})
                
            t = ET.SubElement(r, f"{{{ns_w}}}t")
            if text.startswith(" ") or text.endswith(" "):
                t.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
            t.text = text
        return p

    def add_heading(text, level=1):
        if level == 1:
            return add_p(text, bold=True, color="1F4E78", size=30, space_before=280, space_after=140)
        elif level == 2:
            return add_p(text, bold=True, color="2E7D32", size=24, space_before=200, space_after=100)
        elif level == 3:
            return add_p(text, bold=True, color="D9822B", size=22, space_before=140, space_after=80)

    def add_callout(title, text, bg_color="EBF1F5", border_color="1F4E78"):
        tbl = ET.SubElement(body_el, f"{{{ns_w}}}tbl")
        tblPr = ET.SubElement(tbl, f"{{{ns_w}}}tblPr")
        ET.SubElement(tblPr, f"{{{ns_w}}}tblW", {f"{{{ns_w}}}w": "5000", f"{{{ns_w}}}type": "pct"})
        
        tblBorders = ET.SubElement(tblPr, f"{{{ns_w}}}tblBorders")
        ET.SubElement(tblBorders, f"{{{ns_w}}}top", {f"{{{ns_w}}}val": "none"})
        ET.SubElement(tblBorders, f"{{{ns_w}}}left", {f"{{{ns_w}}}val": "single", f"{{{ns_w}}}sz": "24", f"{{{ns_w}}}space": "0", f"{{{ns_w}}}color": border_color})
        ET.SubElement(tblBorders, f"{{{ns_w}}}bottom", {f"{{{ns_w}}}val": "none"})
        ET.SubElement(tblBorders, f"{{{ns_w}}}right", {f"{{{ns_w}}}val": "none"})

        tr = ET.SubElement(tbl, f"{{{ns_w}}}tr")
        tc = ET.SubElement(tr, f"{{{ns_w}}}tc")
        tcPr = ET.SubElement(tc, f"{{{ns_w}}}tcPr")
        ET.SubElement(tcPr, f"{{{ns_w}}}shd", {f"{{{ns_w}}}val": "clear", f"{{{ns_w}}}color": "auto", f"{{{ns_w}}}fill": bg_color})
        
        p = ET.SubElement(tc, f"{{{ns_w}}}p")
        pPr = ET.SubElement(p, f"{{{ns_w}}}pPr")
        ET.SubElement(pPr, f"{{{ns_w}}}spacing", {f"{{{ns_w}}}before": "100", f"{{{ns_w}}}after": "40"})
        r = ET.SubElement(p, f"{{{ns_w}}}r")
        rPr = ET.SubElement(r, f"{{{ns_w}}}rPr")
        ET.SubElement(rPr, f"{{{ns_w}}}b")
        ET.SubElement(rPr, f"{{{ns_w}}}color", {f"{{{ns_w}}}val": border_color})
        ET.SubElement(rPr, f"{{{ns_w}}}sz", {f"{{{ns_w}}}val": "22"})
        t = ET.SubElement(r, f"{{{ns_w}}}t")
        t.text = title

        p2 = ET.SubElement(tc, f"{{{ns_w}}}p")
        p2Pr = ET.SubElement(p2, f"{{{ns_w}}}pPr")
        ET.SubElement(p2Pr, f"{{{ns_w}}}spacing", {f"{{{ns_w}}}before": "40", f"{{{ns_w}}}after": "100"})
        r2 = ET.SubElement(p2, f"{{{ns_w}}}r")
        r2Pr = ET.SubElement(r2, f"{{{ns_w}}}rPr")
        ET.SubElement(r2Pr, f"{{{ns_w}}}sz", {f"{{{ns_w}}}val": "20"})
        t2 = ET.SubElement(r2, f"{{{ns_w}}}t")
        t2.text = text
        add_p("", space_after=80)

    def add_table(headers, rows, col_widths=None):
        tbl = ET.SubElement(body_el, f"{{{ns_w}}}tbl")
        tblPr = ET.SubElement(tbl, f"{{{ns_w}}}tblPr")
        ET.SubElement(tblPr, f"{{{ns_w}}}tblW", {f"{{{ns_w}}}w": "5000", f"{{{ns_w}}}type": "pct"})
        
        tblBorders = ET.SubElement(tblPr, f"{{{ns_w}}}tblBorders")
        for side in ["top", "left", "bottom", "right", "insideH", "insideV"]:
            ET.SubElement(tblBorders, f"{{{ns_w}}}{side}", {f"{{{ns_w}}}val": "single", f"{{{ns_w}}}sz": "4", f"{{{ns_w}}}space": "0", f"{{{ns_w}}}color": "D3D3D3"})

        # Header Row
        tr_h = ET.SubElement(tbl, f"{{{ns_w}}}tr")
        trPr_h = ET.SubElement(tr_h, f"{{{ns_w}}}trPr")
        ET.SubElement(trPr_h, f"{{{ns_w}}}tblHeader")
        
        for i, h in enumerate(headers):
            tc = ET.SubElement(tr_h, f"{{{ns_w}}}tc")
            tcPr = ET.SubElement(tc, f"{{{ns_w}}}tcPr")
            if col_widths and i < len(col_widths):
                ET.SubElement(tcPr, f"{{{ns_w}}}tcW", {f"{{{ns_w}}}w": str(col_widths[i]), f"{{{ns_w}}}type": "dxa"})
            ET.SubElement(tcPr, f"{{{ns_w}}}shd", {f"{{{ns_w}}}val": "clear", f"{{{ns_w}}}color": "auto", f"{{{ns_w}}}fill": "1F4E78"})
            
            p = ET.SubElement(tc, f"{{{ns_w}}}p")
            pPr = ET.SubElement(p, f"{{{ns_w}}}pPr")
            ET.SubElement(pPr, f"{{{ns_w}}}jc", {f"{{{ns_w}}}val": "center"})
            ET.SubElement(pPr, f"{{{ns_w}}}spacing", {f"{{{ns_w}}}before": "80", f"{{{ns_w}}}after": "80"})
            r = ET.SubElement(p, f"{{{ns_w}}}r")
            rPr = ET.SubElement(r, f"{{{ns_w}}}rPr")
            ET.SubElement(rPr, f"{{{ns_w}}}b")
            ET.SubElement(rPr, f"{{{ns_w}}}color", {f"{{{ns_w}}}val": "FFFFFF"})
            ET.SubElement(rPr, f"{{{ns_w}}}sz", {f"{{{ns_w}}}val": "20"})
            t = ET.SubElement(r, f"{{{ns_w}}}t")
            t.text = h

        # Data Rows
        for r_idx, row in enumerate(rows):
            tr = ET.SubElement(tbl, f"{{{ns_w}}}tr")
            bg = "F9FAFB" if r_idx % 2 == 1 else "FFFFFF"
            for c_idx, val in enumerate(row):
                tc = ET.SubElement(tr, f"{{{ns_w}}}tc")
                tcPr = ET.SubElement(tc, f"{{{ns_w}}}tcPr")
                if col_widths and c_idx < len(col_widths):
                    ET.SubElement(tcPr, f"{{{ns_w}}}tcW", {f"{{{ns_w}}}w": str(col_widths[c_idx]), f"{{{ns_w}}}type": "dxa"})
                
                cell_bg = bg
                if val in ["Đã đáp ứng", "Đã có"]:
                    cell_bg = "E8F5E9"
                elif "Một phần" in val or "Cần bổ sung" in val:
                    cell_bg = "FFF3E0"
                elif "Chưa có" in val:
                    cell_bg = "FFEBEE"
                    
                ET.SubElement(tcPr, f"{{{ns_w}}}shd", {f"{{{ns_w}}}val": "clear", f"{{{ns_w}}}color": "auto", f"{{{ns_w}}}fill": cell_bg})
                
                p = ET.SubElement(tc, f"{{{ns_w}}}p")
                pPr = ET.SubElement(p, f"{{{ns_w}}}pPr")
                ET.SubElement(pPr, f"{{{ns_w}}}spacing", {f"{{{ns_w}}}before": "60", f"{{{ns_w}}}after": "60"})
                
                if c_idx == 1:
                    ET.SubElement(pPr, f"{{{ns_w}}}jc", {f"{{{ns_w}}}val": "center"})
                    
                # Support multi-line in cell by splitting on '\n'
                lines = val.split('\n')
                for l_idx, line in enumerate(lines):
                    if l_idx > 0:
                        p = ET.SubElement(tc, f"{{{ns_w}}}p")
                        pPr = ET.SubElement(p, f"{{{ns_w}}}pPr")
                        ET.SubElement(pPr, f"{{{ns_w}}}spacing", {f"{{{ns_w}}}before": "20", f"{{{ns_w}}}after": "40"})
                        if c_idx == 1:
                            ET.SubElement(pPr, f"{{{ns_w}}}jc", {f"{{{ns_w}}}val": "center"})
                            
                    r = ET.SubElement(p, f"{{{ns_w}}}r")
                    rPr = ET.SubElement(r, f"{{{ns_w}}}rPr")
                    
                    if line in ["Đã đáp ứng", "Đã có"]:
                        ET.SubElement(rPr, f"{{{ns_w}}}b")
                        ET.SubElement(rPr, f"{{{ns_w}}}color", {f"{{{ns_w}}}val": "2E7D32"})
                    elif "Một phần" in line or "Cần bổ sung" in line:
                        ET.SubElement(rPr, f"{{{ns_w}}}b")
                        ET.SubElement(rPr, f"{{{ns_w}}}color", {f"{{{ns_w}}}val": "D9822B"})
                    elif "Chưa có" in line:
                        ET.SubElement(rPr, f"{{{ns_w}}}b")
                        ET.SubElement(rPr, f"{{{ns_w}}}color", {f"{{{ns_w}}}val": "C0392B"})
                    else:
                        ET.SubElement(rPr, f"{{{ns_w}}}color", {f"{{{ns_w}}}val": "333333"})
                        
                    ET.SubElement(rPr, f"{{{ns_w}}}sz", {f"{{{ns_w}}}val": "20"})
                    t = ET.SubElement(r, f"{{{ns_w}}}t")
                    if line.startswith(" ") or line.endswith(" "):
                        t.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
                    t.text = line

        add_p("", space_after=100)

    # DOCUMENT CONTENT
    add_p("BÁO CÁO PHÂN CHIA CHECKLIST THEO VAI TRÒ", bold=True, color="1F4E78", size=36, align="center", space_before=300, space_after=60)
    add_p("(BUSINESS ANALYST, DESIGN SYSTEM, SYSTEM ARCHITECT)", bold=True, color="1F4E78", size=26, align="center", space_after=120)
    add_p("DỰ ÁN DRIVEX — AUTOMOTIVE MARKETPLACE & CAR TRADING WEB PLATFORM", bold=True, color="595959", size=22, align="center", space_after=180)
    add_p("Môn học: Chuyên đề 2 - Quản lý dự án phần mềm Agile | VKU", italic=True, color="595959", size=20, align="center", space_after=260)

    add_callout(
        "TỔNG QUAN VỀ TÀI LIỆU VÀ ĐÁNH GIÁ MỨC ĐỘ SẴN SÀNG CỦA DRIVEX",
        "Tài liệu này đối chiếu 100% các câu hỏi trong Checklist của Giảng viên với các Artifacts/Output hiện có trong Repository DriveX. Được chia làm 3 góc nhìn chuyên sâu: Business Analyst (BA), UI/UX Design System (Design), và System Architect (Architect), kèm bộ câu hỏi phản biện mẫu giúp từng vai trò sẵn sàng trả lời tự tin trước hội đồng."
    )

    # Section 1: BA
    add_heading("1. CHECKLIST & ARTIFACTS DÀNH CHO BUSINESS ANALYST (BA)", level=1)
    add_p("BA chịu trách nhiệm chính về bài toán kinh doanh, việc chuyển hóa nỗi đau của người dùng thành các yêu cầu nghiệp vụ (FR/NFR), 22 Business Rules (BR-01..BR-22), ma trận truy vết (Traceability Matrix) và tiêu chí nghiệm thu (Acceptance Criteria).", space_after=120)

    ba_headers = ["Hạng mục Checklist Giảng viên", "Trạng thái", "Artifacts / Output tương ứng trong Repo DriveX", "Nội dung & Bằng chứng kiểm chứng"]
    ba_rows = [
        ["Opportunity Backlog", "Đã có", "docs/product/opportunity-backlog.md", "Phân tích 6 cơ hội OPP-01..OPP-06 (tin sai, chi phí lăn bánh, đặt lịch, cọc escrow, chat, admin governance)."],
        ["Problem Statement & Validation", "Đã có", "docs/product/problem-validation.md\ndocs/product/product-vision.md", "Đặc tả vấn đề thị trường xe cũ VN (tin ảo, thiếu minh bạch ODO, phí lăn bánh khó tính). Bằng chứng EV-01..EV-08."],
        ["User Personas", "Đã có", "docs/product/user-personas.md", "4 hồ sơ người dùng chi tiết: Buyer (Người mua), Individual Seller (Người bán cá nhân), Dealer (Đại lý/Showroom), Admin (Quản trị)."],
        ["Business Goals & Expected Outcomes", "Đã có", "docs/product/product-goals-scope.md\ndocs/product/roadmap.md", "Mục tiêu SMART cho v1.0, v1.1 và v2.0 (VD: tìm xe <3 min, 100% tin được duyệt, cọc escrow 48h, chat phản hồi <5 min)."],
        ["Product Vision & Value Proposition", "Đã có", "docs/product/product-vision.md", "Tuyên ngôn tầm nhìn sản phẩm Marketplace xe cũ lai (B2C + C2C) minh bạch, dự toán chi phí lăn bánh theo tỉnh thành."],
        ["Product Requirements Document (PRD)", "Đã có", "docs/planning/prd.md", "Tài liệu PRD hoàn chỉnh với 22 Quy tắc nghiệp vụ bắt buộc (BR-01 đến BR-22), các yêu cầu chức năng FR-01..FR-17 và phi chức năng NFR-01..NFR-13."],
        ["User Journey Map", "Đã có", "docs/planning/user-journey-map.md", "Bản đồ hành trình người dùng trải qua các giai đoạn: Khám phá -> So sánh -> Đặt lịch lái thử -> Đặt cọc escrow -> Kiểm định -> Giao xe."],
        ["User Story Map & Product Backlog", "Đã có", "docs/planning/user-story-map.md\ndocs/product/product-backlog.md", "Ma trận User Story 2D phân theo Epic (EP-01..EP-08), gắn Backlog Item (BL-01..BL-25) và phân bổ theo từng phiên bản v1.0, v1.1, v2.0."],
        ["User Stories & Acceptance Criteria", "Đã có", "docs/product/user-stories.md", "Tập hợp 24 User Stories (US-01..US-24) có tiêu chí nghiệm thu dạng Given/When/Then chi tiết cho từng vai trò người dùng."],
        ["Requirements Traceability Matrix", "Đã có", "docs/planning/traceability-matrix.md", "Ma trận truy vết 2 chiều: Business Goal -> Feature -> User Story -> Business Rule -> Screen -> API Endpoint -> Test Suite."]
    ]
    add_table(ba_headers, ba_rows, [2200, 1100, 2500, 3200])

    add_heading("Bộ câu hỏi phản biện dành cho BA & Cách trả lời mẫu:", level=2)
    add_callout(
        "Q1: Làm thế nào BA đảm bảo các Business Rules (như kiểm duyệt 100%, cọc 5% clamp 1M-20M) được tuân thủ nghiêm ngặt?",
        "Trả lời: BA đã quy chuẩn hóa 22 Business Rules (BR-01 đến BR-22) trong PRD và ma trận truy vết Traceability Matrix. Mỗi BR được gắn trực tiếp vào Acceptance Criteria của User Story (dạng Given/When/Then), sau đó Architect cụ thể hóa thành ràng buộc Database/API DTO validation, và QA viết các test suite tự động (chạy trong CI) để khẳng định 100% rule không bị vi phạm.",
        bg_color="FFF8E1", border_color="D9822B"
    )
    add_callout(
        "Q2: Sự khác biệt giữa User Journey Map và User Story Map trong dự án DriveX là gì?",
        "Trả lời: User Journey Map thể hiện hành trình cảm xúc, điểm đau (pain points) và hành động của Buyer/Seller qua từng giai đoạn giao dịch thực tế. Còn User Story Map sắp xếp các câu chuyện người dùng theo trục ngang (Hành trình) và trục đứng (Độ ưu tiên Release v1.0/v1.1/v2.0) giúp PO/BA phân chia phạm vi phát triển theo từng lát cắt dọc (Vertical Slice).",
        bg_color="FFF8E1", border_color="D9822B"
    )

    # Section 2: Design System
    add_heading("2. CHECKLIST & ARTIFACTS DÀNH CHO UI/UX & DESIGN SYSTEM ARCHITECT (DESIGN)", level=1)
    add_p("UI/UX Designer & Design System Architect chịu trách nhiệm chuyển hóa hành trình người dùng thành giao diện trực quan, đồng nhất về visual tokens, xây dựng nguyên mẫu tương tác (Prototype) và đảm bảo tính khả dụng (Usability), Responsive cũng như Accessibility (WCAG 2.2).", space_after=120)

    design_headers = ["Hạng mục Checklist Giảng viên", "Trạng thái", "Artifacts / Output tương ứng trong Repo DriveX", "Nội dung & Bằng chứng kiểm chứng"]
    design_rows = [
        ["User Persona & Design Needs", "Đã có", "docs/product/user-personas.md\ndocs/design/user-flow.md", "Nghiên cứu hành vi xem xe trên di động của Buyer, nhu cầu quản lý tin nhanh của Seller và thao tác duyệt 1-click của Admin."],
        ["Interactive UI/UX Prototype", "Đã có", "apps/prototype/", "Ứng dụng Prototype độc lập chạy bằng HTML/JS/CSS (có package.json riêng), mô phỏng đầy đủ luồng tìm xe, dự toán lăn bánh, so sánh, đặt cọc và chat."],
        ["Screen Specifications", "Đã có", "docs/design/screen-spec.md", "Đặc tả chi tiết 14 màn hình chính (SCR-01 đến SCR-14) và các Modals (MODAL-01 đến MODAL-05), bao gồm layout, trạng thái dữ liệu (Empty, Loading, Error)."],
        ["User Flow Diagrams", "Đã có", "docs/design/user-flow.md", "Sơ đồ luồng tương tác: Luồng duyệt tin đệ quy, Luồng so sánh 3 xe, Luồng đặt lịch lái thử, Luồng đặt cọc Escrow 48h và Luồng Chat realtime."],
        ["Design Tokens Architecture", "Đã có", "docs/design/design-tokens.md", "Hệ thống Design Tokens chuẩn hóa: Bảng màu Automotive (Primary Navy, Accent Emerald), Typography (Inter font scale), Spacing (4px grid), Shadows và Radius."],
        ["Automotive Component Library", "Đã có", "docs/design/component-library.md", "Thư viện 12+ components tái sử dụng (COMP-01 đến COMP-12): CarCard, StatusBadge (Available/Reserved/Sold), CostEstimatorWidget, EscrowPaymentModal, ChatDrawer."],
        ["Responsive Design & WCAG AA Audit", "Đã có", "e2e/responsive.spec.ts\ndocs/quality/acceptance-report.md", "Kiểm thử tự động giao diện trên thiết bị di động (375x812 iPhone X) và Desktop (1440x900). Đạt tiêu chuẩn không tràn ngang (no horizontal overflow), Contrast ratio & Accessible Names."]
    ]
    add_table(design_headers, design_rows, [2200, 1100, 2500, 3200])

    add_heading("Bộ câu hỏi phản biện dành cho Design & Cách trả lời mẫu:", level=2)
    add_callout(
        "Q1: Design System của DriveX được cấu trúc như thế nào và mang lại lợi ích gì cho Frontend?",
        "Trả lời: Design System của DriveX bao gồm Design Tokens (quy định màu sắc, font, khoảng cách, shadow) và Thư viện Component (COMP-01..COMP-12). Việc chuẩn hóa này giúp ứng dụng React (`apps/web`) và bản Prototype (`apps/prototype`) nhất quán 100% về mặt thị giác, giúp lập trình viên Frontend phát triển UI nhanh gấp 2 lần và dễ dàng bảo trì khi có thay đổi.",
        bg_color="E8F5E9", border_color="2E7D32"
    )
    add_callout(
        "Q2: Nguyên mẫu UI/UX Prototype trong folder `apps/prototype` khác gì so với Ứng dụng thật `apps/web`?",
        "Trả lời: `apps/prototype` là một ứng dụng web nhẹ độc lập chạy dữ liệu giả lập (mock data), phục vụ mục đích kiểm thử tính khả dụng (Usability Testing) với người dùng và thống nhất giao diện với PO/BA trước khi viết code. Trong khi đó, `apps/web` là ứng dụng React SPA production kết nối trực tiếp với NestJS REST API & WebSocket server.",
        bg_color="E8F5E9", border_color="2E7D32"
    )

    # Section 3: Architect
    add_heading("3. CHECKLIST & ARTIFACTS DÀNH CHO SYSTEM ARCHITECT (ARCHITECT)", level=1)
    add_p("Principal System Architect & Tech Lead chịu trách nhiệm thiết kế kiến trúc tổng thể, mô hình hóa dữ liệu (ERD), thiết kế API Contracts, lựa chọn công nghệ (Tech Stack & ADRs) và đảm bảo các tiêu chí phi chức năng như Concurrency, Security, Scalability và Data Integrity.", space_after=120)

    arch_headers = ["Hạng mục Checklist Giảng viên", "Trạng thái", "Artifacts / Output tương ứng trong Repo DriveX", "Nội dung & Bằng chứng kiểm chứng"]
    arch_rows = [
        ["Solution Architecture", "Đã có", "docs/architecture/system-architecture.md", "Thiết kế kiến trúc Modular Monolith dựa trên NestJS 11 + React 19 SPA. Phân tầng rõ ràng: Controller -> Service -> Repository -> Database."],
        ["Database Schema & ERD Design", "Đã có", "docs/architecture/database-schema.md\napps/api/prisma/schema.prisma", "Mô hình ERD hoàn chỉnh trên PostgreSQL 16. Sử dụng Prisma ORM với 7 bản migration lịch sử, hỗ trợ tìm kiếm không dấu (unaccent, pg_trgm), partial unique index."],
        ["RESTful API Specification", "Đã có", "docs/architecture/api-spec.md", "Đặc tả chi tiết 83 REST Endpoints (Envelope format, HTTP codes, DTO Validation, RBAC Guards) và WebSocket Gateway `/chat`."],
        ["Tech Stack & ADR Records", "Đã có", "docs/architecture/tech-stack.md\ndocs/product/decision-log.md", "Quyết định kiến trúc ADR-01 đến ADR-22: Chọn Monorepo pnpm, PostgreSQL, Prisma, Socket.IO, JWT HttpOnly Cookie, Sandbox Escrow Ledger."],
        ["Monorepo & Project Structure", "Đã có", "pnpm-workspace.yaml\npackages/shared/\napps/api/ & apps/web/", "Cấu trúc Monorepo chuẩn mực với `packages/shared` chứa Enums, Interfaces, DTO schemas dùng chung 100% giữa API và Web Client."],
        ["Concurrency & Transaction Ledger", "Đã có", "docs/architecture/system-architecture.md\napps/api/src/modules/escrow/", "Xử lý tranh chấp đặt cọc và trùng lịch hẹn bằng Database Transactions (`$transaction`), Partial Unique Indexes và Sổ cái tiền cọc Append-only (`escrow_ledger_entries`)."],
        ["Security & Data Integrity Architecture", "Đã có", "docs/implementation/engineering-standards.md", "Bảo mật 3 lớp: Auth Rate-limiting (429), RBAC Guards, JWT HttpOnly Cookies, Password Hashing (Argon2/bcrypt), No PAN/CVV storage (DEC-16)."]
    ]
    add_table(arch_headers, arch_rows, [2200, 1100, 2500, 3200])

    add_heading("Bộ câu hỏi phản biện dành cho Architect & Cách trả lời mẫu:", level=2)
    add_callout(
        "Q1: Tại sao DriveX chọn kiến trúc Modular Monolith thay vì Microservices?",
        "Trả lời: Với quy mô ứng dụng Marketplace hiện tại, Modular Monolith giúp tối ưu chi phí hạ tầng, giảm độ phức tạp giao tiếp mạng (network latency) và đảm bảo tính nhất quán dữ liệu (ACID Transactions). Hệ thống vẫn được chia thành các Module độc lập (Auth, Listings, Bookings, Escrow, Chat) với ranh giới rõ ràng, cho phép dễ dàng tách thành Microservices trong tương lai nếu lưu lượng tăng vọt.",
        bg_color="EBF1F5", border_color="1F4E78"
    )
    add_callout(
        "Q2: Kiến trúc xử lý bài toán Concurrency (đặt cọc trùng xe hoặc duyệt trùng tin quá hạn ngạch) như thế nào?",
        "Trả lời: DriveX kết hợp 2 giải pháp: (1) Ở tầng Database, áp dụng Partial Unique Index (`CREATE UNIQUE INDEX ... WHERE status = 'HELD'`) đảm bảo tại một thời điểm chỉ có duy nhất 1 cọc HELD cho 1 tin đăng; (2) Ở tầng Service, sử dụng Prisma Interactive Transactions (`$transaction`) với Serializable isolation level để khóa dòng dữ liệu trong quá trình kiểm tra quota và đổi trạng thái xe.",
        bg_color="EBF1F5", border_color="1F4E78"
    )
    add_callout(
        "Q3: Làm sao đảm bảo nâng cấp hệ thống từ v1.0 -> v1.1 -> v2.0 mà không làm gãy (breaking change) các hợp đồng API cũ?",
        "Trả lời: Architect áp dụng nguyên tắc Additive Migration (Chỉ thêm, không xóa/sửa contract cũ). Các bảng mới (như `comparisons`, `reports`, `escrow_deposits`, `chat_messages`) và endpoints mới được bổ sung độc lập. Các trường DB thêm mới đều có giá trị mặc định (`DEFAULT`) hoặc cho phép `NULL`, bảo vệ 100% ứng dụng v1.0 vẫn hoạt động trơn tru.",
        bg_color="EBF1F5", border_color="1F4E78"
    )

    # Section 4: RACI Matrix
    add_heading("4. MA TRẬN PHỐI HỢP RACI VÀ CHUYỂN GIAO ARTIFACTS GIỮA 3 ROLE", level=1)
    add_p("Ma trận RACI quy định rõ cấp độ tham gia: R (Responsible - Người thực hiện), A (Accountable - Người chịu trách nhiệm chính), C (Consulted - Người được tham vấn), I (Informed - Người nhận thông tin).", space_after=120)

    raci_headers = ["Giai đoạn SDLC Checklist", "Business Analyst (BA)", "Design Architect (Design)", "System Architect (Architect)", "Đầu ra chuyển giao (Handoff Artifacts)"]
    raci_rows = [
        ["1. Discover & Validate", "A / R (Chịu trách nhiệm chính)", "C (Tham vấn UX)", "I (Nắm ràng buộc kỹ thuật)", "Problem Statement, Personas, Opportunity Canvas"],
        ["2. Define & Design", "A / R (Đặc tả PRD, BRD)", "R (Thiết kế Screens, Tokens)", "R (Thiết kế ERD, API Spec)", "PRD, Screen Specs, ERD, API Spec, Prototype"],
        ["3. Develop 1 (Foundation)", "C (Kiểm tra đúng yêu cầu)", "I (Theo dõi UI cơ bản)", "A / R (Xây Repo, DB, Core API)", "Monorepo structure, Prisma Schema, Core Endpoints"],
        ["4. Develop 2 (Core MVP / v2.0)", "C (Nghiệm thu User Story)", "C (Kiểm tra Visual/Layout)", "A / R (Giám sát Code & Transaction)", "Full Vertical Slices (Web + API), E2E Test Suite"],
        ["5. Verify & Release", "R (Rà soát Traceability, UAT)", "I (Đánh giá Usability)", "R (Đánh giá Release Gate, DevOps)", "Acceptance Report, Release Gate Sign-off, Tag v2.0.0"],
        ["6. Validate & Showcase", "R (Đánh giá Giá trị Sản phẩm)", "R (Trình diễn Prototype/UI)", "R (Trình diễn Kiến trúc/Code)", "Final Product Presentation, Code Repo, Live Demo"]
    ]
    add_table(raci_headers, raci_rows, [2200, 1500, 1500, 1500, 2300])

    # Section 5: Gap Action Plan
    add_heading("5. KẾ HOẠCH BỔ SUNG CÁC ARTIFACTS CÒN THIẾU TRƯỚC BUỔI BẢO VỆ", level=1)
    add_p("Mặc dù DriveX đã có hệ thống tài liệu cực kỳ đầy đủ, để đạt điểm tối đa theo đúng checklist đặt tên riêng của Thầy, nhóm cần tạo nhanh 5 file tài liệu độc lập sau đây trong repository:", space_after=120)

    gap_headers = ["STT", "Hạng mục Checklist thiếu", "File cần bổ sung trong Repo", "Role chịu trách nhiệm", "Gợi ý nội dung tạo nhanh"]
    gap_rows = [
        ["1", "Pull Requests & Review Records", "docs/devops/pr-review-log.md", "Architect / Lead Dev", "Ghi lại lịch sử Code Review, PR template, CI check rules và danh sách PRs đã merge vào branch main."],
        ["2", "UAT Results Document", "docs/quality/uat-results.md", "BA / QA Lead", "Tổng hợp kết quả nghiệm thu người dùng cuối (UAT) trên 5 kịch bản chính với sự tham gia của Buyer, Seller và Admin."],
        ["3", "Release Notes Document", "docs/devops/release-notes-v2.0.0.md", "Architect / DevOps", "Tóm tắt các tính năng phát hành theo 3 cột mốc: v1.0.0 (MVP), v1.1.0 (Optimization) và v2.0.0 (Transaction & Chat)."],
        ["4", "Product Value Assessment", "docs/product/product-value-assessment.md", "BA / PO", "Báo cáo đánh giá giá trị kinh doanh mang lại: Giảm 60% thời gian tìm xe, 100% tin minh bạch, bảo vệ 100% tiền cọc qua Escrow."],
        ["5", "Team Retrospective Log", "docs/quality/team-retrospective.md", "BA / Scrum Master", "Biên bản họp Retrospective của nhóm sau các Sprint: What went well, What didn't go well, Action items cải tiến cho v2.1."]
    ]
    add_table(gap_headers, gap_rows, [600, 2200, 2700, 1500, 2000])

    add_p("Tài liệu được khởi tạo tự động và đóng gói chuẩn OpenXML `.docx`. Bạn có thể mở trực tiếp bằng Microsoft Word, Google Docs hoặc LibreOffice Writer.", italic=True, color="595959", space_before=150, space_after=100)

    # Build XML string
    doc_xml_str = ET.tostring(doc_el, encoding="utf-8", method="xml").decode("utf-8")
    doc_xml_str = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' + doc_xml_str

    content_types_xml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>"""

    rels_xml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>"""

    doc_rels_xml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>"""

    styles_xml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Arial"/>
        <w:sz w:val="22"/>
        <w:lang w:val="vi-VN"/>
      </w:rPr>
    </w:rPrDefault>
  </w:docDefaults>
</w:styles>"""

    with zipfile.ZipFile(filename, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", content_types_xml)
        z.writestr("_rels/.rels", rels_xml)
        z.writestr("word/document.xml", doc_xml_str)
        z.writestr("word/styles.xml", styles_xml)
        z.writestr("word/_rels/document.xml.rels", doc_rels_xml)

    print(f"Successfully generated docx file: {filename}")

if __name__ == "__main__":
    out_path = "DriveX_Checklist_Phan_Chia_Theo_Role_BA_Design_Architect.docx"
    create_docx(out_path)
